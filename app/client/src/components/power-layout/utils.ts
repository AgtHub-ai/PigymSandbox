import { CurrentMenu, MenuItem } from './interface'
import {
  filterTree,
  genActualUrl,
  hasContentArray,
  recursionTree,
} from '@/utils'

import _ from 'lodash'

export const getCurrentMenu = (
  menus: MenuItem[],
  pathname: string,
  params: Record<string, any>
) => {
  let res: CurrentMenu | null = null
  recursionTree(menus, {
    visit: (
      node: MenuItem,
      parent: MenuItem,
      index: number,
      path: MenuItem[],
      depth: number
    ) => {
      const currentUrl = genActualUrl(node.url || '', params)
      if (currentUrl === pathname) {
        res = {
          menu: node,
          parent,
          index,
          path,
          depth,
          top: _.head(path),
        }
      }
    },
  })
  return res
}

export const getTitle = (item?: MenuItem, language?: string) => {
  if (!item) return ''
  let label = item?.title
  if (item.locale && language) {
    label = item.locale[language]
  }
  return label
}

export const filterAuthMenus = (menus: MenuItem[], authCodes?: string[]) => {
  return filterTree(
    menus,
    (item) => {
      if (item.authCode) {
        return authCodes.includes(item.authCode)
      }
      return true
    },
    { childrenKey: 'children', keepWithTrue: false }
  )
}

export class MenuTreeNode {
  constructor(
    public key: string,
    public data?: MenuItem,
    public children?: MenuTreeNode[],
    public parent?: MenuTreeNode,
    public index?: number,
    public depth?: number
  ) {}
}

export class MenuTree {
  private root: MenuTreeNode
  private dataSource: MenuItem[] = []
  private treeNodeMap: Map<string, MenuTreeNode>
  private rawDataMap: Map<string, MenuItem>
  private urlKeyMap: Map<string, string>
  constructor(dataSource: MenuItem[] = []) {
    this.updateDataSource(dataSource)
    console.log(this)
  }
  private buildTree(parent: MenuTreeNode, items: MenuItem[], depth: number) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const itemData = item
      const node = new MenuTreeNode(
        item.key,
        itemData,
        [],
        parent,
        i,
        depth + 1
      )

      this.rawDataMap.set(item.key, item)
      parent.children.push(node)
      this.treeNodeMap.set(item.key, node)

      this.urlKeyMap.set(item.url, item.key)
      if (hasContentArray(item.children)) {
        this.buildTree(node, item.children, depth + 1)
      }
    }
  }

  private compileUrlKeyMap(params: Record<string, any>) {
    const data = Object.fromEntries(this.urlKeyMap.entries())
    const compiledData = _.mapKeys(data, (value, key) => {
      return genActualUrl(key, params)
    })
    return new Map<string, string>(Object.entries(compiledData))
  }

  findNodeKeyByUrl(url: string, params?: Record<string, any>) {
    const compiledMap = this.compileUrlKeyMap(params)
    return compiledMap.get(url)
  }

  getCurrentMenu(pathname: string, params: Record<string, any>) {
    const node = this.findNodeByUrl(pathname, params)
    if (node) {
      const path = this.findNoePathByNode(node)
      const res = {
        menu: node.data,
        parent: node.parent.data,
        index: node.index,
        path: path.map((item) => item.data),
        depth: node.depth,
        top: _.head(path)?.data,
      }
      return res
    }
    return null
  }

  updateDataSource(dataSource: MenuItem[]) {
    this.root = new MenuTreeNode('root', null, [], null, null, 0)
    this.dataSource = dataSource
    this.treeNodeMap = new Map()
    this.rawDataMap = new Map()
    this.urlKeyMap = new Map()
    this.buildTree(this.root, this.dataSource, 0)
  }
  findNode(key: string) {
    return this.treeNodeMap.get(key)
  }

  findNodeByUrl(url: string, params?: Record<string, any>) {
    const key = this.findNodeKeyByUrl(url, params)
    return this.findNode(key)
  }

  findRawData(key: string) {
    return this.rawDataMap.get(key)
  }

  findNoePathByNode(node: MenuTreeNode) {
    const path = [node]
    while ((node = node?.parent)) {
      if (node.key !== 'root') {
        path.unshift(node)
      }
    }
    return path
  }
  findNodePathByKey(key: string) {
    let node = this.findNode(key)
    const path = []
    while (node && node.key !== 'root') {
      path.unshift(node)
      node = node.parent
    }
    return path
  }

  findRawDataPath(key: string) {
    const nodePath = this.findNodePathByKey(key)
    return nodePath.map((node) => {
      return this.rawDataMap.get(node.key)
    })
  }
}
